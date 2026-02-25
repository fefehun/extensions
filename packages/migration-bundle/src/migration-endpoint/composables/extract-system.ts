import type { Accountability, Permission, Preset, SchemaOverview, Settings, Share } from '@directus/types';
import type { Access, CommentRaw, DashboardRaw, DirectusError, Extension, Folder, ModifiedFlowRaw, OperationRaw, PanelRaw, PolicyRaw, RoleRaw, Scope, SystemExtract, Translation, UserRaw } from '../../types/extension';
import saveToFile from '../../utils/save-file';
import {
	directusDashboardFields,
	directusFlowFields,
	directusFolderFields,
	directusOperationFields,
	directusPanelFields,
	directusPolicyFields,
	directusPresetFields,
	directusRoleFields,
	directusSettingsFields,
	directusUserFields,
} from '../../utils/system-fields';

async function extractSystemData({ res, services, accountability, schema, scope, folder, storage }: { res: any; services: any; accountability: Accountability; schema: SchemaOverview; scope: Scope; folder: string; storage: string }): Promise<SystemExtract> {
	const {
		AccessService,
		CommentsService,
		DashboardsService,
		ExtensionsService,
		FilesService,
		FlowsService,
		FoldersService,
		OperationsService,
		PanelsService,
		PermissionsService,
		PoliciesService,
		PresetsService,
		RolesService,
		SettingsService,
		SharesService,
		TranslationsService,
		UsersService,
	} = services;

	const roleService = new RolesService({ accountability, schema });
	const policyService = new PoliciesService({ accountability, schema });
	const permissionService = new PermissionsService({ accountability, schema });
	const userService = new UsersService({ accountability, schema });
	const accessService = new AccessService({ accountability, schema });
	const folderService = new FoldersService({ accountability, schema });
	const fileService = new FilesService({ accountability, schema });
	const dashboardService = new DashboardsService({ accountability, schema });
	const flowService = new FlowsService({ accountability, schema });
	const panelService = new PanelsService({ accountability, schema });
	const operationService = new OperationsService({ accountability, schema });
	const settingsService = new SettingsService({ accountability, schema });
	const translationService = new TranslationsService({ accountability, schema });
	const presetService = new PresetsService({ accountability, schema });
	const extensionService = new ExtensionsService({ accountability, schema });
	const commentService = new CommentsService({ accountability, schema });
	const shareService = new SharesService({ accountability, schema });

	try {
		// Get users granular options with defaults
		const usersGranular = scope.usersGranular || {
			roles: true,
			policies: true,
			permissions: true,
			userAccounts: true,
			access: true,
		};

		const shouldFetchRoles = scope.users && usersGranular.roles;
		const shouldFetchPolicies = scope.users && usersGranular.policies;
		const shouldFetchPermissions = scope.users && usersGranular.permissions;
		const shouldFetchUsers = scope.users && usersGranular.userAccounts;
		const shouldFetchAccess = scope.users && usersGranular.access;

		res.write(shouldFetchRoles ? '* Fetching roles' : '* Skipping roles\r\n\r\n');
		const roles: RoleRaw[] = shouldFetchRoles ? await roleService.readByQuery({ fields: directusRoleFields, limit: -1 }) : [];

		if (shouldFetchRoles) {
			res.write(' ...');
			await saveToFile(roles, 'roles', fileService, folder, storage);
			res.write('done\r\n\r\n');
		}

		res.write(shouldFetchPolicies ? '* Fetching policies' : '* Skipping policies\r\n\r\n');
		const policies: PolicyRaw[] = shouldFetchPolicies ? await policyService.readByQuery({ fields: directusPolicyFields, limit: -1 }) : [];

		if (shouldFetchPolicies) {
			res.write(' ...');
			await saveToFile(policies, 'policies', fileService, folder, storage);
			res.write('done\r\n\r\n');
		}

		res.write(shouldFetchPermissions ? '* Fetching permissions' : '* Skipping permissions\r\n\r\n');
		const permissions: Permission[] = shouldFetchPermissions ? await permissionService.readByQuery({ limit: -1 }) : [];

		if (shouldFetchPermissions) {
			res.write(' ...');
			await saveToFile(permissions, 'permissions', fileService, folder, storage);
			res.write('done\r\n\r\n');
		}

		res.write(shouldFetchUsers ? '* Fetching users' : '* Skipping users\r\n\r\n');
		const users: UserRaw[] = shouldFetchUsers ? await userService.readByQuery({ fields: directusUserFields, limit: -1 }) : [];

		if (shouldFetchUsers) {
			res.write(' ...');
			await saveToFile(users, 'users', fileService, folder, storage);
			res.write('done\r\n\r\n');
		}

		res.write(shouldFetchAccess ? '* Fetching access' : '* Skipping access\r\n\r\n');
		const access: Access[] = shouldFetchAccess ? await accessService.readByQuery({ limit: -1 }) : [];

		if (shouldFetchAccess) {
			res.write(' ...');
			await saveToFile(access, 'access', fileService, folder, storage);
			res.write('done\r\n\r\n');
		}

		// Folders: fetch if files or content is selected (backward compatibility)
		const shouldFetchFolders = scope.files === true || (scope.content && scope.files !== false);
		res.write(shouldFetchFolders ? '* Fetching folders' : '* Skipping folders\r\n\r\n');
		const folders: Folder[] = shouldFetchFolders ? await folderService.readByQuery({ fields: directusFolderFields, filter: { id: { _neq: folder } }, limit: -1 }) : [];

		if (shouldFetchFolders) {
			res.write(' ...');
			await saveToFile(folders, 'folders', fileService, folder, storage);
			res.write('done\r\n\r\n');
		}

		res.write(scope.dashboards ? '* Fetching dashboards' : '* Skipping dashboards\r\n\r\n');
		const dashboards: DashboardRaw[] = scope.dashboards ? await dashboardService.readByQuery({ fields: directusDashboardFields, limit: -1 }) : [];

		if (scope.dashboards) {
			res.write(' ...');
			await saveToFile(dashboards, 'dashboards', fileService, folder, storage);
			res.write('done\r\n\r\n');
		}

		res.write(scope.dashboards ? '* Fetching panels' : '* Skipping panels\r\n\r\n');
		const panels: PanelRaw[] = scope.dashboards ? await panelService.readByQuery({ fields: directusPanelFields, limit: -1 }) : [];

		if (scope.dashboards) {
			res.write(' ...');
			await saveToFile(panels, 'panels', fileService, folder, storage);
			res.write('done\r\n\r\n');
		}

		res.write(scope.flows ? '* Fetching flows' : '* Skipping flows\r\n\r\n');
		let flows: ModifiedFlowRaw[] = scope.flows ? await flowService.readByQuery({ fields: directusFlowFields, limit: -1 }) : [];

		// Filter flows by selectedFlows if specified
		if (scope.flows && scope.selectedFlows && scope.selectedFlows.length > 0) {
			flows = flows.filter(f => scope.selectedFlows!.includes(f.id));
			res.write(`  (filtered to ${flows.length} selected flows)\r\n`);
		}

		if (scope.flows) {
			res.write(' ...');
			await saveToFile(flows, 'flows', fileService, folder, storage);
			res.write('done\r\n\r\n');
		}

		res.write(scope.flows ? '* Fetching operations' : '* Skipping operations\r\n\r\n');
		let operations: OperationRaw[] = scope.flows ? await operationService.readByQuery({ fields: directusOperationFields, limit: -1 }) : [];

		// Filter operations to only include those belonging to selected flows
		if (scope.flows && flows.length > 0) {
			const includedFlowIds = new Set(flows.map(f => f.id));
			operations = operations.filter(op => includedFlowIds.has(op.flow));
		}

		if (scope.flows) {
			res.write(' ...');
			await saveToFile(operations, 'operations', fileService, folder, storage);
			res.write('done\r\n\r\n');
		}

		res.write('* Fetching settings');
		const settings: Settings = await settingsService.readSingleton({ fields: directusSettingsFields });
		res.write(' ...');
		await saveToFile(settings, 'settings', fileService, folder, storage);
		res.write('done\r\n\r\n');

		res.write('* Fetching translations');
		const translations: Translation[] = await translationService.readByQuery({ limit: -1 });
		res.write(' ...');
		await saveToFile(translations, 'translations', fileService, folder, storage);
		res.write('done\r\n\r\n');

		res.write(scope.presets ? '* Fetching presets' : '* Skipping presets');
		const presets: Preset[] = scope.presets ? await presetService.readByQuery({ fields: directusPresetFields, limit: -1 }) : [];

		if (scope.presets) {
			res.write(' ...');
			await saveToFile(presets, 'presets', fileService, folder, storage);
			res.write('done\r\n\r\n');
		}

		res.write(scope.extensions ? '* Fetching extensions' : '* Skipping extensions\r\n\r\n');
		let extensions: Extension[] = scope.extensions ? await extensionService.readAll() : [];

		// Filter extensions by selectedExtensions if specified
		if (scope.extensions && scope.selectedExtensions && scope.selectedExtensions.length > 0) {
			extensions = extensions.filter(e =>
				scope.selectedExtensions!.includes(e.schema?.name || e.id) ||
				(e.bundle && scope.selectedExtensions!.includes(e.bundle)),
			);
			res.write(`  (filtered to ${extensions.length} selected extensions)\r\n`);
		}

		if (scope.extensions) {
			res.write(' ...');
			await saveToFile(extensions, 'extensions', fileService, folder, storage);
			res.write('done\r\n\r\n');
		}

		res.write(scope.comments ? '* Fetching comments' : '* Skipping comments');
		const comments: CommentRaw[] = scope.comments ? await commentService.readByQuery({ limit: -1 }) : [];

		if (scope.comments) {
			res.write(' ...');
			await saveToFile(comments, 'comments', fileService, folder, storage);
			res.write('done\r\n\r\n');
		}

		res.write(scope.users ? '* Fetching shares' : '* Skipping shares\r\n\r\n');
		const shares: Share[] = scope.users ? await shareService.readByQuery({ limit: -1 }) : [];

		if (scope.users) {
			res.write(' ...');
			await saveToFile(shares, 'shares', fileService, folder, storage);
			res.write('done\r\n\r\n');
		}

		return {
			roles,
			policies,
			permissions,
			users,
			access,
			folders,
			dashboards,
			flows,
			panels,
			operations,
			settings,
			translations,
			presets,
			extensions,
			comments,
			shares,
			system_errors: null,
		};
	}
	catch (error) {
		console.error(error);
		return {
			roles: null,
			policies: null,
			permissions: null,
			users: null,
			access: null,
			folders: null,
			dashboards: null,
			flows: null,
			panels: null,
			operations: null,
			settings: null,
			translations: null,
			presets: null,
			extensions: null,
			comments: null,
			shares: null,
			system_errors: error as DirectusError,
		};
	}
}

export default extractSystemData;
